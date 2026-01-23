package rs.ac.bg.etf.pp1;

import java.util.ArrayList;
import java.util.List;

import org.apache.log4j.Logger;

import rs.ac.bg.etf.pp1.ast.*;
import rs.etf.pp1.symboltable.Tab;
import rs.etf.pp1.symboltable.concepts.Obj;
import rs.etf.pp1.symboltable.concepts.Struct;

public class SemAnalyzer extends VisitorAdaptor {
	
	private boolean errorDetected = false;
	Logger log = Logger.getLogger(getClass());
	private Obj currentProgam;
	private Struct currentType;
	private int constant;
	private Struct constantType;
	private Struct boolType = Tab.find("bool").getType();
	private Struct setType = Tab.find("set").getType();
	private Obj mainMethod;
	private Obj currentMethod;
	private boolean returnHappened = false;
	private int depth = 0;
	int nVars = 0;

	/* LOG MESSAGES */
	public void report_error(String message, SyntaxNode info) {
		errorDetected  = true;
		StringBuilder msg = new StringBuilder(message);
		int line = (info == null) ? 0: info.getLine();
		if (line != 0)
			msg.append (" on line ").append(line);
		log.error(msg.toString());
	}

	public void report_info(String message, SyntaxNode info) {
		StringBuilder msg = new StringBuilder(message); 
		int line = (info == null) ? 0: info.getLine();
		if (line != 0)
			msg.append (" on line ").append(line);
		log.info(msg.toString());
	}
	
	public boolean passed() {
		return !errorDetected;
	}
	
	
	/* PROGRAM  */

	@Override
	public void visit(ProgramName programName) {
		currentProgam = Tab.insert(Obj.Prog, programName.getI1(), Tab.noType);
		Tab.openScope();
	}
	
	@Override
	public void visit(Program program) {
		nVars = Tab.currentScope().getnVars();
		
		
		Tab.chainLocalSymbols(currentProgam);
		Tab.closeScope();
		currentProgam = null;
		
		if(mainMethod == null || mainMethod.getLevel()>0) {
			report_error("Program does not have a main method", program);
		}
	}
	
	/* CONSTS DECLARATIONS */
	@Override
	public void visit(ConDecl conDecl) {
		Obj conObj = Tab.find(conDecl.getI1());
		if(conObj != Tab.noObj) {
			report_error("Duplicate constant definition: " + conDecl.getI1(), conDecl);
		}
		else {
			if(constantType.assignableTo(currentType)) {
				conObj = Tab.insert(Obj.Con, conDecl.getI1(), currentType);
				conObj.setAdr(constant);
				report_info("Found constant declaration: " + conDecl.getI1(), conDecl);
			}
			else {
				report_error("Invalid constant assignment for: " + conDecl.getI1(), conDecl);
			}
		}
	}
	
	@Override
	public void visit(Constant_num constantNum) {
		constant = constantNum.getN1();
		constantType = Tab.intType;
	}
	
	@Override
	public void visit(Constant_char constantChar) {
		constant = constantChar.getC1();
		constantType = Tab.charType;
	}
	
	@Override
	public void visit(Constant_bool constantBool) {
		constant = constantBool.getB1();
		constantType = boolType;
	}
	
	//VARS
	@Override
	public void visit(VarDecVar_ident varDeclIdent) {
		Obj varObj = Tab.find(varDeclIdent.getI1());
		if(varObj == Tab.noObj) {
			varObj = Tab.insert(Obj.Var, varDeclIdent.getI1(), currentType);	
		}
		else{
			report_error("Duplicate variable definition: " + varDeclIdent.getI1(), varDeclIdent);
		}
	}
	
	//NIJE PROVERENO DA LI JE U METODI ILI NE??????
	@Override
	public void visit(VarDecVar_array varDeclArray) {
		Obj varObj;
		if(currentMethod != null) {
			varObj = Tab.currentScope.findSymbol(varDeclArray.getI1());
		} else {
			varObj = Tab.find(varDeclArray.getI1());
		}
		
		if(varObj == Tab.noObj || varObj == null) {
			varObj = Tab.insert(Obj.Var, varDeclArray.getI1(), new Struct(Struct.Array, currentType));
		}
		else{
			report_error("Duplicate variable definition: " + varDeclArray.getI1(), varDeclArray);
		}
	}
	
	//METHODS
	@Override
	public void visit(MethodInfo_void methodInfoVoid) {
		methodInfoVoid.obj = currentMethod = Tab.insert(Obj.Meth, methodInfoVoid.getI1(), Tab.noType);
		Tab.openScope();
		
		if(methodInfoVoid.getI1().equalsIgnoreCase("main"))
			mainMethod = currentMethod;
	}
	
	@Override
	public void visit(MethodInfo_type methodInfoType) {
		methodInfoType.obj = currentMethod = Tab.insert(Obj.Meth, methodInfoType.getI2(), currentType);
		Tab.openScope();
	}
	
	@Override
    public void visit(MethodDecl methodDecl) {
        Tab.chainLocalSymbols(currentMethod);
        Tab.closeScope();

        if(currentMethod.getType() != Tab.noType && !returnHappened) {
            report_error("Missing return statement in function: " + currentMethod.getName(), methodDecl);
        }
        returnHappened = false;
        currentMethod = null;
    }
	
	//PARAMETERS
	@Override
	public void visit(FormPar_ident formParIdent) {
		Obj varObj = null;
		if(currentMethod == null)
			report_error("Semantic error. [FormPar_var]", formParIdent);
		else
			varObj = Tab.currentScope().findSymbol(formParIdent.getI2());
		
		if(varObj == null || varObj == Tab.noObj) {
			varObj = Tab.insert(Obj.Var, formParIdent.getI2(), currentType);
			varObj.setFpPos(1);
			currentMethod.setLevel(currentMethod.getLevel() + 1);
		}
		else{
			report_error("Duplicate formal parameter definition: " + formParIdent.getI2(), formParIdent);
		}
	}
	
	@Override
	public void visit(FormPar_array formParArray) {
		Obj varObj = null;
		if(currentMethod == null)
			report_error("Semantic error. [FormPar_var]", formParArray);
		else
			varObj = Tab.currentScope().findSymbol(formParArray.getI2());
		
		if(varObj == null || varObj == Tab.noObj) {
			varObj = Tab.insert(Obj.Var, formParArray.getI2(), new Struct(Struct.Array, currentType));
			varObj.setFpPos(1);
			currentMethod.setLevel(currentMethod.getLevel() + 1);
		}
		else{
			report_error("Duplicate formal parameter definition: " + formParArray.getI2(), formParArray);
		}
	}
	
	//DESIGNATOR
	@Override
	public void visit(Designator_ident designatorIdent) {
		Obj varObj = Tab.find(designatorIdent.getI1());
		if (varObj == Tab.noObj) {
			report_error("Accessing undefined variable: " + designatorIdent.getI1(), designatorIdent);
			designatorIdent.obj = Tab.noObj;
		} else if (varObj.getKind() != Obj.Var && varObj.getKind() != Obj.Con && varObj.getKind() != Obj.Meth) {
			report_error("Invalid variable: " + designatorIdent.getI1(), designatorIdent);
			designatorIdent.obj = Tab.noObj;
		} else {
			designatorIdent.obj = varObj;
			if (varObj.getKind() == Obj.Con) {
				report_info("Accessing constant '" + varObj.getName() + "'", designatorIdent);
			} else if (varObj.getKind() == Obj.Var) {
				if (varObj.getLevel() == 1 && varObj.getFpPos() == 1) {
					report_info("Using formal argument '" + varObj.getName() + "'", designatorIdent);
				} else if (varObj.getLevel() == 0) {
					report_info("Accessing global variable '" + varObj.getName() + "'", designatorIdent);
				} else {
					report_info("Accessing local variable '" + varObj.getName() + "'", designatorIdent);
				}
			}
		}
	}	
	
	@Override
	public void visit(DesignatorArrayName designatorArrayName) {
		Obj arrObj = Tab.find(designatorArrayName.getI1());
		if (arrObj == Tab.noObj) {
			report_error("Accessing undefined array variable: " + designatorArrayName.getI1(), designatorArrayName);
			designatorArrayName.obj = Tab.noObj;
		} else if (arrObj.getKind() != Obj.Var || arrObj.getType().getKind() != Struct.Array) {
			report_error("Invalid array variable: " + designatorArrayName.getI1(), designatorArrayName);
			designatorArrayName.obj = Tab.noObj;
		} else {
			designatorArrayName.obj = arrObj;
		}
	}
	
	@Override
	public void visit(Designator_array designatorArray) {
		Obj arrObj = designatorArray.getDesignatorArrayName().obj;
		if (arrObj == Tab.noObj) {
			designatorArray.obj = Tab.noObj;
		} else if (!designatorArray.getExpr().struct.equals(Tab.intType)) {
			report_error("Indexing with non-integer value", designatorArray);
			designatorArray.obj = Tab.noObj;
		} else {
			designatorArray.obj = new Obj(Obj.Elem, arrObj.getName() + "[$]", arrObj.getType().getElemType());
			report_info("Accessing array element: " + arrObj.getName(), designatorArray);
		}
	}
	
	//DESIGNATOR STATEMENT
	@Override
	public void visit(DesignatorStatement_assign designatorStatementAssign) {
		int kind = designatorStatementAssign.getDesignator().obj.getKind();
		if (kind != Obj.Var && kind != Obj.Elem) {
			report_error("Assignment to an invalid variable: " + designatorStatementAssign.getDesignator().obj.getName(), designatorStatementAssign);	
		} else if (!designatorStatementAssign.getExpr().struct.assignableTo(designatorStatementAssign.getDesignator().obj.getType())) {
			report_error("Invalid value assignment to variable: " + designatorStatementAssign.getDesignator().obj.getName(), designatorStatementAssign);
		}
	}
	
	@Override
	public void visit(DesignatorStatement_inc designatorStatementInc) {
		int kind = designatorStatementInc.getDesignator().obj.getKind();
		if (kind != Obj.Var && kind != Obj.Elem) {
			report_error("Incrementing an invalid variable: " + designatorStatementInc.getDesignator().obj.getName(), designatorStatementInc);	
		} else if (!designatorStatementInc.getDesignator().obj.getType().equals(Tab.intType)) {
			report_error("Incrementing a non-integer variable: " + designatorStatementInc.getDesignator().obj.getName(), designatorStatementInc);
		}
	}
	
	@Override
	public void visit(DesignatorStatement_dec designatorStatementDec) {
		int kind = designatorStatementDec.getDesignator().obj.getKind();
		if (kind != Obj.Var && kind != Obj.Elem) {
			report_error("Decrementing an invalid variable: " + designatorStatementDec.getDesignator().obj.getName(), designatorStatementDec);	
		} else if (!designatorStatementDec.getDesignator().obj.getType().equals(Tab.intType)) {
			report_error("Decrementing a non-integer variable: " + designatorStatementDec.getDesignator().obj.getName(), designatorStatementDec);
		}
	}
	
	private void checkMethodCallParams(Obj methodObj, ActPars actPars, SyntaxNode info) {
        List<Struct> fpList = new ArrayList<>();
        for(Obj local: methodObj.getLocalSymbols()) {
            if(local.getKind() == Obj.Var && local.getLevel() == 1 && local.getFpPos() == 1) {
                fpList.add(local.getType());
            }
        }
        ActParCounter counter = new ActParCounter();
        actPars.traverseBottomUp(counter);
        List<Struct> list = counter.finalList;

        try {
            if(fpList.size() != list.size()) {
                throw new Exception("Size mismatch");
            }
            
            for(int i=0; i<fpList.size(); i++) {
                Struct fps = fpList.get(i);
                Struct aps = list.get(i);
                if(!fps.assignableTo(aps)) {
                    throw new Exception("Type mismatch");
                }
            }
            
        } catch (Exception e) {
            report_error("[" + e.getMessage() + "] Incompatible parameters in method call: " + methodObj.getName(), info);
        }
    }
	
	@Override
	public void visit(DesignatorStatement_call designatorStatementCall) {
		Obj methodObj = designatorStatementCall.getDesignator().obj;
		if (methodObj.getKind() != Obj.Meth ) {
			report_error("Calling an invalid method: " + methodObj.getName(), designatorStatementCall);	
		} else {
			checkMethodCallParams(methodObj, designatorStatementCall.getActPars(), designatorStatementCall);
			report_info("Function call: " + methodObj.getName(), designatorStatementCall);
		}
	}
	
	@Override
	public void visit(DesignatorStatement_assign_setop designatorStatementAssignSetop) {
		Obj leftObj = designatorStatementAssignSetop.getDesignator().obj;
		Obj midObj = designatorStatementAssignSetop.getDesignator1().obj;
		Obj rightObj = designatorStatementAssignSetop.getDesignator2().obj;
		
		int leftKind = leftObj.getKind();
		if (leftKind != Obj.Var && leftKind != Obj.Elem) {
			report_error("SETOP assignment to an invalid variable: " + leftObj.getName(), designatorStatementAssignSetop);
		} else if (leftObj == Tab.noObj || midObj == Tab.noObj || rightObj == Tab.noObj) {
			report_error("SETOP operation with an undefined designator", designatorStatementAssignSetop);
		} else if (!leftObj.getType().equals(setType) || !midObj.getType().equals(setType) || !rightObj.getType().equals(setType)) {
			report_error("SETOP operation requires sets as operands", designatorStatementAssignSetop);
		} else {
			report_info("SETOP (UNION) operation: " + leftObj.getName() + " := " + midObj.getName() + " union " + rightObj.getName(), designatorStatementAssignSetop);
		}
	}
	
	//STATEMENT
	@Override
	public void visit(Statement_read statementRead) {
		int kind = statementRead.getDesignator().obj.getKind();
		Struct type = statementRead.getDesignator().obj.getType();
		if (kind != Obj.Var && kind != Obj.Elem) {
			report_error("Reading into an invalid variable: " + statementRead.getDesignator().obj.getName(), statementRead);	
		} else if (!type.equals(Tab.intType) && !type.equals(Tab.charType) && !type.equals(boolType)) {
			report_error("Reading a non-int/char/bool variable: " + statementRead.getDesignator().obj.getName(), statementRead);
		}
	}
	
	@Override
	public void visit(Statement_print statementPrint) {
		Struct type = statementPrint.getExpr().struct;
		if (!type.equals(Tab.intType) && !type.equals(Tab.charType) && !type.equals(boolType)  && !type.equals(setType)) {
			report_error("Printing a non-int/char/bool/set expression", statementPrint);
		}
	}
	
	@Override
	public void visit(Statement_print_num statementPrintNum) {
		Struct type = statementPrintNum.getExpr().struct;
		if (!type.equals(Tab.intType) && !type.equals(Tab.charType) && !type.equals(boolType) && !type.equals(setType)) {
			report_error("Printing a non-int/char/bool/set expression", statementPrintNum);
		}
	}
	
	@Override
	public void visit(Statement_return statementReturn) {
		returnHappened = true;
		if(currentMethod.getType() != Tab.noType) {
			report_error("Invalid return statement in method: " + currentMethod.getName(), statementReturn);
		}
	}
	
	@Override
	public void visit(Statement_return_expr statementReturnExpr) {
		returnHappened = true;
		if(!currentMethod.getType().equals(statementReturnExpr.getExpr().struct)) {
			report_error("Invalid return statement in method: " + currentMethod.getName(), statementReturnExpr);
		}
	}
	
	@Override
	public void visit(DoSeparate doSeparate) {
		depth++;
	}
	
	@Override
	public void visit(Statement_do_while statementDoWhile) {
		depth--;
	}
	
	@Override
	public void visit(ForSeparate forSeparate) {
		depth++;
	}
	
	@Override
	public void visit(Statement_for statementFor) {
		depth--;
	}
	
	@Override
	public void visit(Statement_break statementBrake) {
		if(depth==0) {
			report_error("Break statement not inside a loop", statementBrake);
		}
	}
	
	@Override
	public void visit(Statement_continue statementContinue) {
		if(depth==0) {
			report_error("Continue statement not inside a loop", statementContinue);
		}
	}
	
	//CONDITIONS
	@Override
	public void visit(CondFact_expr condFactExpr) {
		if(!condFactExpr.getExpr().struct.equals(boolType)) {
			report_error("Logical operand is not of type bool", condFactExpr);
			condFactExpr.struct = Tab.noType;
		} else {
			condFactExpr.struct = boolType;
		}
	}
	
	@Override
	public void visit(CondFact_relop condFactRelop) {
		Struct left = condFactRelop.getExpr().struct;
		Struct right = condFactRelop.getExpr1().struct;
		if(left.compatibleWith(right)) {
			if(left.isRefType() || right.isRefType()) {
				if((condFactRelop.getRelop() instanceof Relop_eq) || (condFactRelop.getRelop() instanceof Relop_neq)) {
					condFactRelop.struct = boolType;
				} else {
					report_error("Comparing reference types with an invalid relational operator", condFactRelop);
					condFactRelop.struct = Tab.noType;
				}
			} else {
				condFactRelop.struct = boolType;
			}
		} else {
			report_error("Logical operands are not compatible", condFactRelop);
			condFactRelop.struct = Tab.noType;
		}
	}
	
	@Override
	public void visit(CondFactList_fact condFactListFact) {
		condFactListFact.struct = condFactListFact.getCondFact().struct; 
	}
	
	@Override
	public void visit(CondFactList_and condFactListAnd) {
		Struct left = condFactListAnd.getCondFactList().struct;
		Struct right = condFactListAnd.getCondFact().struct;
		if(left.equals(boolType) && right.equals(boolType)) {
			condFactListAnd.struct = boolType;
		} else {
			report_error("AND operation on non-bool values", condFactListAnd);
			condFactListAnd.struct = Tab.noType;
		}
	}
	
	@Override
	public void visit(CondTerm condTerm) {
		condTerm.struct = condTerm.getCondFactList().struct;
	}
	
	@Override
	public void visit(CondTermList_term condTermListTerm) {
		condTermListTerm.struct = condTermListTerm.getCondTerm().struct;
		if(!condTermListTerm.struct.equals(boolType)) {
			report_error("Condition is not of type bool", condTermListTerm);
		}
	}
	
	@Override
	public void visit(CondTermList_or condTermListOr) {
		Struct left = condTermListOr.getCondTermList().struct;
		Struct right = condTermListOr.getCondTerm().struct;
		if(left.equals(boolType) && right.equals(boolType)) {
			condTermListOr.struct = boolType;
		} else {
			report_error("OR operation on non-bool values", condTermListOr);
			condTermListOr.struct = Tab.noType;
			report_error("Condition is not of type bool", condTermListOr);
		}
	}
	
	@Override
	public void visit(Condition condition) {
		condition.struct = condition.getCondTermList().struct;
	}
	
	//FACTORS	
	@Override
	public void visit(FactorSub_character factorSubCharacter) {
		factorSubCharacter.struct = Tab.charType;
	}
	
	@Override
	public void visit(FactorSub_number factorSubNumber) {
		factorSubNumber.struct = Tab.intType;
	}
	
	@Override
	public void visit(FactorSub_bool factorSubBool) {
		factorSubBool.struct = boolType;
	}
	
	@Override
	public void visit(FactorSub_designator factorSubDesignator) {
		factorSubDesignator.struct = factorSubDesignator.getDesignator().obj.getType();
	}
	
	@Override
	public void visit(FactorSub_call factorSubCall) {
		Obj methodObj = factorSubCall.getDesignator().obj;
		if (methodObj.getKind() != Obj.Meth ) {
			report_error("Calling an invalid method: " + methodObj.getName(), factorSubCall);	
			factorSubCall.struct = Tab.noType;
		} else {
			factorSubCall.struct = methodObj.getType();
			checkMethodCallParams(methodObj, factorSubCall.getActPars(), factorSubCall);
			report_info("Function call: " + methodObj.getName(), factorSubCall);
		}
	}
	
	@Override
	public void visit(FactorSub_new_array factorSubNewArray) {
		if(!factorSubNewArray.getExpr().struct.equals(Tab.intType)) {
			report_error("Array size is not an integer", factorSubNewArray);
			factorSubNewArray.struct = Tab.noType;
		} else {
			if (currentType.equals(setType)) {
				factorSubNewArray.struct = setType;
			} else {
				factorSubNewArray.struct = new Struct(Struct.Array, currentType);
			}
		}
	}
	
	@Override
	public void visit(FactorSub_expr factorSubExpr) {
		factorSubExpr.struct = factorSubExpr.getExpr().struct;
	}
	
	@Override
	public void visit(Factor_minus factorMinus) {
		if(factorMinus.getFactorSub().struct.equals(Tab.intType)) {
			factorMinus.struct = Tab.intType;
		}else {
			report_error("Minus operator in front of a non-integer value", factorMinus);
			factorMinus.struct = Tab.noType;
		}
	}
	
	@Override
	public void visit(Factor_plus factorPlus) {
		factorPlus.struct = factorPlus.getFactorSub().struct;
	}
	
	
	//Term
	@Override
	public void visit(Term_factor termFactor) {
		termFactor.struct = termFactor.getFactor().struct;
	}
	
	@Override
	public void visit(Term_mulop termMulop) {
		Struct left = termMulop.getTerm().struct;
		Struct right = termMulop.getFactor().struct;
		if (left.equals(Tab.intType) && right.equals(Tab.intType)) {
			termMulop.struct = Tab.intType;
		} else{
			report_error("MULOP operation on non-integer values", termMulop);
			termMulop.struct = Tab.noType;
		}
	}
	
	//Expression
	@Override
	public void visit(Expr_term exprTerm) {
		exprTerm.struct = exprTerm.getTerm().struct;
	}
	
	@Override
	public void visit(Expr_addop exprAddop) {
		Struct left = exprAddop.getExpr().struct;
		Struct right = exprAddop.getTerm().struct;
		if (left.equals(Tab.intType) && right.equals(Tab.intType)) {
			exprAddop.struct = Tab.intType;
		} else{
			report_error("ADDOP operation on non-integer values", exprAddop);
			exprAddop.struct = Tab.noType;
		}
	}
	
	@Override
	public void visit(Expr_map exprMap) {
		Obj functionObj = exprMap.getDesignator().obj;
		Obj arrayObj = exprMap.getDesignator1().obj;
		
		if (functionObj == Tab.noObj || arrayObj == Tab.noObj) {
			report_error("MAP operation with an undefined designator", exprMap);
			exprMap.struct = Tab.noType;
		} else if (functionObj.getKind() != Obj.Meth) {
			report_error("MAP operation requires a function as the first operand", exprMap);
			exprMap.struct = Tab.noType;
		} else if (arrayObj.getType().getKind() != Struct.Array) {
			report_error("MAP operation requires an array as the second operand", exprMap);
			exprMap.struct = Tab.noType;
		} else if (!arrayObj.getType().getElemType().equals(Tab.intType)) {
			report_error("MAP operation requires an array of integers", exprMap);
			exprMap.struct = Tab.noType;
		} else if (!functionObj.getType().equals(Tab.intType)) {
			report_error("MAP operation requires a function that returns an integer", exprMap);
			exprMap.struct = Tab.noType;
		} else {
			List<Struct> fpList = new ArrayList<>();
			for(Obj local: functionObj.getLocalSymbols()) {
				if(local.getKind() == Obj.Var && local.getLevel() == 1 && local.getFpPos() == 1) {
					fpList.add(local.getType());
				}
			}
			
			if(fpList.size() != 1) {
				report_error("MAP operation requires a function with exactly one parameter", exprMap);
				exprMap.struct = Tab.noType;
			} else if (!fpList.get(0).equals(Tab.intType)) {
				report_error("MAP operation requires a function with an integer parameter", exprMap);
				exprMap.struct = Tab.noType;
			} else {
				exprMap.struct = Tab.intType;
				report_info("MAP operation: function " + functionObj.getName() + " applied to array " + arrayObj.getName() + " (sum of return values)", exprMap);
			}
		}
	}
	
	//Type
	@Override
	public void visit(Type type) {
		Obj typeObj = Tab.find(type.getI1());
		if(typeObj == Tab.noObj) {
			report_error("Data type does not exist: " + type.getI1(), type);
			type.struct = currentType = Tab.noType;
		}
		else if(typeObj.getKind() != Obj.Type) {
			report_error("Invalid data type: " + type.getI1(), type);
			type.struct = currentType = Tab.noType;
		}
		else
			type.struct = currentType = typeObj.getType();
	}
}

/*
	@Override
	public void visit(FactorSub_call factorSubCall) {
		int kind = factorSubCall.getDesignator().obj.getKind();
		if (kind != Obj.Meth ) {
			report_error("Calling an invalid method: " + factorSubCall.getDesignator().obj.getName(), factorSubCall);	
			factorSubCall.struct = Tab.noType;
		} else {
			factorSubCall.struct = factorSubCall.getDesignator().obj.getType();
			
			List<Struct> fpList = new ArrayList<>();
			for(Obj local: factorSubCall.getDesignator().obj.getLocalSymbols()) {
				if(local.getKind() == Obj.Var && local.getLevel() == 1 && local.getFpPos() == 1) {
					fpList.add(local.getType());
				}
			}
			ActParCounter counter = new ActParCounter();
			factorSubCall.getActPars().traverseBottomUp(counter);
			List<Struct> list = counter.finalList;

			try {
				if(fpList.size() != list.size()) {
					throw new Exception("Size mismatch");
				}
				
				for(int i=0; i<fpList.size(); i++) {
					Struct fps = fpList.get(i);
					Struct aps = list.get(i);
					if(!fps.assignableTo(aps)) {
						throw new Exception("Type mismatch");
					}
				}
				
			} catch (Exception e) {
				report_error("[" + e.getMessage() + "] Incompatible parameters in method call: " + factorSubCall.getDesignator().obj.getName(), factorSubCall);
			}
			report_info("Function call: " + factorSubCall.getDesignator().obj.getName(), factorSubCall);
		}
	} 
		
	@Override
	public void visit(DesignatorStatement_call designatorStatementCall) {
		int kind = designatorStatementCall.getDesignator().obj.getKind();
		if (kind != Obj.Meth ) {
			report_error("Calling an invalid method: " + designatorStatementCall.getDesignator().obj.getName(), designatorStatementCall);	
		} else {
			List<Struct> fpList = new ArrayList<>();
			for(Obj local: designatorStatementCall.getDesignator().obj.getLocalSymbols()) {
				if(local.getKind() == Obj.Var && local.getLevel() == 1 && local.getFpPos() == 1) {
					fpList.add(local.getType());
				}
			}
			ActParCounter counter = new ActParCounter();
			designatorStatementCall.getActPars().traverseBottomUp(counter);
			List<Struct> list = counter.finalList;

			try {
				if(fpList.size() != list.size()) {
					throw new Exception("Size mismatch");
				}
				
				for(int i=0; i<fpList.size(); i++) {
					Struct fps = fpList.get(i);
					Struct aps = list.get(i);
					if(!fps.assignableTo(aps)) {
						throw new Exception("Type mismatch");
					}
				}
				
			} catch (Exception e) {
				report_error("[" + e.getMessage() + "] Incompatible parameters in method call: " + designatorStatementCall.getDesignator().obj.getName(), designatorStatementCall);
			}
			report_info("Function call: " + designatorStatementCall.getDesignator().obj.getName(), designatorStatementCall);
		}
	}*/

