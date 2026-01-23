package rs.ac.bg.etf.pp1;

import rs.ac.bg.etf.pp1.ast.*;
import rs.etf.pp1.mj.runtime.Code;
import rs.etf.pp1.symboltable.Tab;
import rs.etf.pp1.symboltable.concepts.*;
import java.util.*;

public class CodeGenerator extends VisitorAdaptor {
	
	private int mainPC;
	private Struct setType = Tab.find("set").getType();
	private Map<String, List<Integer>> patchAddrs = new HashMap<>();
	private Stack<Integer> skipCondFact = new Stack<>();
	private Stack<Integer> skipCondition = new Stack<>();
	private Stack<Integer> skipThen = new Stack<>();
	private Stack<Integer> skipElse = new Stack<>();
	private Stack<Integer> doBegin = new Stack<>();
	private Stack<Integer> forBegin = new Stack<>();
	private Stack<List<Integer>> breakJump = new Stack<>();
	private Stack<List<Integer>> continueJump = new Stack<>();

	public int getMainPc() {
		// TODO Auto-generated method stub
		return mainPC;
	}
	
	private void printSet() {
		Code.loadConst(1);       // Stack: adr(set), i = 1
		int continueLoopInArr = Code.pc;
		
		Code.put(Code.dup2);        // Stack: adr(set), i, adr(set), i
		Code.put(Code.dup_x2);      // Stack: adr(set), i, i, adr(set), i
		Code.put(Code.pop);         // Stack: adr(set), i, i, adr(set)
		Code.loadConst(0);          // Stack: adr(set), i, i, adr(set), 0
		Code.put(Code.aload);       // Stack: adr(set), i, i, count
		Code.putFalseJump(Code.le, 0);  // Jump to end if i > count (pops i, count)
		int jumpEndOfArr = Code.pc - 2;
		// Stack after comparison: adr(set), i

		// Print set[i]: we have adr(set), i - perfect for aload!
		Code.put(Code.dup2);        // Stack: adr(set), i, adr(set), i
		Code.put(Code.aload);       // Stack: adr(set), i, set[i]
		
		// Print element and space
		Code.loadConst(0);          // Stack: adr(set), i, set[i], 0
		Code.put(Code.print);       // Stack: adr(set), i
		Code.loadConst(32);         // ASCII space
		Code.loadConst(0);
		Code.put(Code.bprint);
		
		// Increment i and continue
		Code.loadConst(1);       // Stack: adr(set), i, 1
		Code.put(Code.add);         // Stack: adr(set), new-i
		Code.putJump(continueLoopInArr);

		Code.fixup(jumpEndOfArr);
		Code.put(Code.pop);         // Stack: adr(set)
		Code.put(Code.pop);         // Stack: (empty)
	}
	
	private void initializePredeclaredMethods() {
        Obj ordMethod = Tab.find("ord");
        Obj chrMethod = Tab.find("chr");
        ordMethod.setAdr(Code.pc);
        chrMethod.setAdr(Code.pc);
        Code.put(Code.enter);
        Code.put(1);
        Code.put(1);
        Code.put(Code.load_n);
        Code.put(Code.exit);
        Code.put(Code.return_);
 
        Obj lenMethod = Tab.find("len");
        lenMethod.setAdr(Code.pc);
        Code.put(Code.enter);
        Code.put(1);
        Code.put(1);
        Code.put(Code.load_n);
        Code.put(Code.arraylength);
        Code.put(Code.exit);
        Code.put(Code.return_);
 
        
        Obj addMeth = Tab.find("add");
        addMeth.setAdr(Code.pc);
        Code.put(Code.enter);
        Code.put(2);    // fp: set a, int b
        Code.put(2);    // lp:

        // check if there is space
        Code.put(Code.load_n);      // Stek: adr(a)
        Code.put(Code.arraylength); // Stek: size(a) + 1
        Code.loadConst(1);       // Stek: size(a) + 1, 1
        Code.put(Code.sub);         // Stek: size(a)
        Code.put(Code.load_n);      // Stek: size(a), adr(a)
        Code.loadConst(0);       // Stek: size(a), adr(a), 0
        Code.put(Code.aload);       // Stek: size(a), len(a)
        Code.putFalseJump(Code.ne, 0);
        int jumpNoSpace = Code.pc - 2;

        // check if set is empty
        Code.put(Code.load_n);      // Stek: adr(a)
        Code.loadConst(0);       // Stek: adr(a), 0
        Code.put(Code.aload);       // Stek: len(a)
        Code.loadConst(0);       // Stek: len(a), 0
        Code.putFalseJump(Code.eq, 0);
        int jumpHaveElem = Code.pc - 2;

        // add first element
        Code.put(Code.load_n);      // Stek: adr(a)
        Code.loadConst(1);       // Stek: adr(a), 1
        Code.putJump(0);
        int jumpAddedFirstElem = Code.pc - 2;

        // check if element is already in list
        Code.fixup(jumpHaveElem);
        Code.put(Code.load_n);      // Stek: adr(a)
        Code.loadConst(1);       // Stek: adr(a), i = 1
        int continueLoopInSet = Code.pc;
        Code.put(Code.dup_x1);      // Stek: i, adr(a), i
        Code.put(Code.aload);       // Stek: i, a[i]
        Code.put(Code.load_1);      // Stek: i, a[i], b
        Code.putFalseJump(Code.ne, 0);
        int jumpAlreadyInSet = Code.pc - 2;

        // check if we reached the end
        Code.loadConst(1);       // Stek: i, 1
        Code.put(Code.add);         // Stek: new-i
        Code.put(Code.load_n);      // Stek: new-i, adr(a)
        Code.put(Code.dup_x1);      // Stek: adr(a), new-i, adr(a)
        Code.put(Code.pop);         // Stek: adr(a), new-i
        Code.put(Code.dup);         // Stek: adr(a), i, i
        Code.put(Code.load_n);      // Stek: adr(a), i, i, adr(a)
        Code.loadConst(0);       // Stek: adr(a), i, i, adr(a), 0
        Code.put(Code.aload);       // Stek: adr(a), i, i, len(a)
        Code.putFalseJump(Code.gt, continueLoopInSet);

        // add element to list
        Code.fixup(jumpAddedFirstElem);
        Code.put(Code.load_1);      // Stek: adr(a), i, b
        Code.put(Code.astore);      // Stek:
        Code.put(Code.load_n);      // Stek: adr(a)
        Code.loadConst(0);       // Stek: adr(a), 0
        Code.put(Code.dup2);        // Stek: adr(a), 0, adr(a), 0
        Code.put(Code.aload);       // Stek: adr(a), 0, len(a)
        Code.loadConst(1);       // Stek: adr(a), 0, len(a), 1
        Code.put(Code.add);         // Stek: adr(a), 0, new-len(a)
        Code.put(Code.astore);      // Stek:
        Code.putJump(0);
        int jumpElemAddedInSet = Code.pc - 2;

        // exit function
        Code.fixup(jumpAlreadyInSet);
        Code.put(Code.pop);
        Code.fixup(jumpNoSpace);
        Code.fixup(jumpElemAddedInSet);
        Code.put(Code.exit);
        Code.put(Code.return_);
		
        // addAll
        Obj addAllMeth = Tab.find("addAll");
        addAllMeth.setAdr(Code.pc);
        Code.put(Code.enter);
        Code.put(2);    // fp: set a, int b
        Code.put(2);    // lp:

        // loop through array
        Code.loadConst(0);       // Stek: i = 0
        int continueLoopInArr = Code.pc;
        Code.put(Code.dup);         // Stek: i, i
        Code.put(Code.load_1);      // Stek: i, i, adr(b)
        Code.put(Code.arraylength); // Stek: i, i, len(b)
        Code.putFalseJump(Code.lt, 0);
        int jumpEndOfArr = Code.pc - 2;

        // call add for b[i]
        Code.put(Code.dup);         // Stek: i, i
        Code.put(Code.load_n);      // Stek: i, i, adr(a)
        Code.put(Code.dup_x1);      // Stek: i, adr(a), i, adr(a)
        Code.put(Code.pop);         // Stek: i, adr(a), i
        Code.put(Code.load_1);      // Stek: i, adr(a), i, adr(b)
        Code.put(Code.dup_x1);      // Stek: i, adr(a), adr(b), i, adr(b)
        Code.put(Code.pop);         // Stek: i, adr(a), adr(b), i
        Code.put(Code.aload);       // Stek: i, adr(a), b[i]
        int offset = addMeth.getAdr() - Code.pc;
        Code.put(Code.call);
        Code.put2(offset);
        Code.loadConst(1);       // Stek: i, 1
        Code.put(Code.add);         // Stek: new-i
        Code.putJump(continueLoopInArr);

        Code.fixup(jumpEndOfArr);
        Code.put(Code.pop);
        Code.put(Code.exit);
        Code.put(Code.return_);
    }
	
	CodeGenerator() {
		this.initializePredeclaredMethods();
	}
	
	@Override
	public void visit(MethodInfo_type methodInfoType) {
		methodInfoType.obj.setAdr(Code.pc);
		Code.put(Code.enter);
		Code.put(methodInfoType.obj.getLevel());
		Code.put(methodInfoType.obj.getLocalSymbols().size());
	}
	
	@Override
	public void visit(MethodInfo_void methodInfoVoid) {
		methodInfoVoid.obj.setAdr(Code.pc);
		if(methodInfoVoid.getI1().equalsIgnoreCase("main")) {
			this.mainPC = Code.pc;
		}
		Code.put(Code.enter);
		Code.put(methodInfoVoid.obj.getLevel());
		Code.put(methodInfoVoid.obj.getLocalSymbols().size());
	}
	
	@Override
	public void visit (MethodDecl methodDecl) {
		Code.put(Code.exit);
		Code.put(Code.return_);
	}
	
	//STATEMENTS
	@Override
	public void visit(Statement_print statementPrint) {
		if(statementPrint.getExpr().struct.equals(Tab.charType)){
			Code.loadConst(0);
			Code.put(Code.bprint);
		} else if(statementPrint.getExpr().struct.equals(setType)) {
			printSet();
		} else {
			Code.loadConst(0);
			Code.put(Code.print);
		}
	}
	
	@Override
	public void visit(Statement_print_num statementPrintNum) {
		Code.loadConst(statementPrintNum.getN2());
		if(statementPrintNum.getExpr().struct.equals(Tab.charType)){
			Code.put(Code.bprint);
		} else {
			Code.put(Code.print);
		}
	}
	
	@Override
	public void visit(Statement_return statementReturn) {
		Code.put(Code.exit);
		Code.put(Code.return_);
	}
	
	@Override
	public void visit(Statement_return_expr statementReturnExpr) {
		Code.put(Code.exit);
		Code.put(Code.return_);
	}
	
	@Override
	public void visit(Statement_read statementRead) {
		if(statementRead.getDesignator().obj.getType().equals(Tab.charType)) {
			Code.put(Code.bread);
		} else {
			Code.put(Code.read);
		}
		Code.store(statementRead.getDesignator().obj);
	}
	
	
	//FACTORS
	@Override
	public void visit(FactorSub_number factorSubNumber) {
		Code.loadConst(factorSubNumber.getN1());
	}
	
	@Override
	public void visit(FactorSub_character factorSubCharacter) {
		Code.loadConst(factorSubCharacter.getC1());
	}
	
	@Override
	public void visit(FactorSub_bool factorSubBool) {
		Code.loadConst(factorSubBool.getB1());
	}
	
	@Override
	public void visit(FactorSub_designator factorSubDesignator) {
		Code.load(factorSubDesignator.getDesignator().obj);
	}
	
	@Override
	public void visit(FactorSub_new_array factorSubNewArray) {
		if(factorSubNewArray.getType().struct.equals(setType)) {
			Code.loadConst(1);
			Code.put(Code.add);
		}
		Code.put(Code.newarray);
		if (factorSubNewArray.getType().struct.equals(Tab.charType)) {
			Code.put(0);
		} else {
			Code.put(1);
		}
	}
	
	@Override
	public void visit(FactorSub_call factorSubCall) {
		int offset = factorSubCall.getDesignator().obj.getAdr() - Code.pc;
		Code.put(Code.call);
		Code.put2(offset);
	}
	
	@Override
	public void visit(Factor_minus factorMinus) {
		Code.put(Code.neg);
	}
	
	//DESIGNATOR
	@Override
	public void visit(DesignatorArrayName designatorArrayName) {
		Code.load(designatorArrayName.obj);
	}
	
	//DESIGNATOR STATEMENTS
	@Override
	public void visit(DesignatorStatement_assign designatorStatementAssign) {
		Code.store(designatorStatementAssign.getDesignator().obj);
	}
	
	@Override
	public void visit(DesignatorStatement_inc designatorStatementInc) {
		if(designatorStatementInc.getDesignator().obj.getKind() == Obj.Elem) {
			Code.put(Code.dup2);
		}
		Code.load(designatorStatementInc.getDesignator().obj);
		Code.loadConst(1);
		Code.put(Code.add);
		Code.store(designatorStatementInc.getDesignator().obj);
	}
	
	@Override
	public void visit(DesignatorStatement_dec designatorStatementDec) {
		if(designatorStatementDec.getDesignator().obj.getKind() == Obj.Elem) {
			Code.put(Code.dup2);
		}
		Code.load(designatorStatementDec.getDesignator().obj);
		Code.loadConst(1);
		Code.put(Code.sub);
		Code.store(designatorStatementDec.getDesignator().obj);
	}
	
	@Override
	public void visit(DesignatorStatement_call designatorStatementCall) {
		int offset = designatorStatementCall.getDesignator().obj.getAdr() - Code.pc;
		Code.put(Code.call);
		Code.put2(offset);
		
		if(designatorStatementCall.getDesignator().obj.getType() != Tab.noType) {
			Code.put(Code.pop);
		}
	}
	
	@Override
	public void visit(DesignatorStatement_assign_setop designatorStatementAssignSetop) {
		Obj set1 = designatorStatementAssignSetop.getDesignator().obj;
		Obj set2 = designatorStatementAssignSetop.getDesignator1().obj;
		Obj set3 = designatorStatementAssignSetop.getDesignator2().obj;
		Obj addMeth = Tab.find("add");

		// 1. Clear set1
		Code.load(set1);
		Code.loadConst(0);
		Code.loadConst(0);
		Code.put(Code.astore);

		// 2. Loop through set2 and add all its elements to set1
		Code.loadConst(1); // i = 1
		int loop2Start = Code.pc;
		
		// Condition: i <= set2[0]?
		Code.put(Code.dup);    // Stack: i, i
		Code.load(set2);       // Stack: i, i, set2_addr
		Code.loadConst(0);     // Stack: i, i, set2_addr, 0
		Code.put(Code.aload);  // Stack: i, i, count2
		Code.putFalseJump(Code.le, 0); // pops i, count2. Stack: i
		int loop2End = Code.pc - 2;

		// Body: call add(set1, set2[i])
		Code.put(Code.dup);       // Stack: i, i
		Code.load(set1);          // Stack: i, i, set1_addr
		Code.put(Code.dup_x1);    // Stack: i, set1_addr, i, set1_addr
		Code.put(Code.pop);       // Stack: i, set1_addr, i
		Code.load(set2);          // Stack: i, set1_addr, i, set2_addr
		Code.put(Code.dup_x1);    // Stack: i, set1_addr, set2_addr, i, set2_addr
		Code.put(Code.pop);       // Stack: i, set1_addr, set2_addr, i
		Code.put(Code.aload);     // Stack: i, set1_addr, set2[i] -> Correct for call
		
		int addOffset = addMeth.getAdr() - Code.pc;
		Code.put(Code.call);
		Code.put2(addOffset);	// add pops its 2 params. Stack: i

		// Increment i
		Code.loadConst(1);
		Code.put(Code.add);
		Code.putJump(loop2Start);

		Code.fixup(loop2End);
		Code.put(Code.pop); // pop remaining i

		// 3. Loop through set3 and add all its elements to set1
		Code.loadConst(1); // i = 1
		int loop3Start = Code.pc;
		
		// Cond: i <= set3[0]?
		Code.put(Code.dup);    // Stack: i, i
		Code.load(set3);       // Stack: i, i, set3_addr
		Code.loadConst(0);     // Stack: i, i, set3_addr, 0
		Code.put(Code.aload);  // Stack: i, i, count3
		Code.putFalseJump(Code.le, 0); // pops i, count3. Stack: i
		int loop3End = Code.pc - 2;

		// Body: call add(set1, set3[i])
		Code.put(Code.dup);       // Stack: i, i
		Code.load(set1);          // Stack: i, i, set1_addr
		Code.put(Code.dup_x1);    // Stack: i, set1_addr, i, set1_addr
		Code.put(Code.pop);       // Stack: i, set1_addr, i
		Code.load(set3);          // Stack: i, set1_addr, i, set3_addr
		Code.put(Code.dup_x1);    // Stack: i, set1_addr, set3_addr, i, set3_addr
		Code.put(Code.pop);       // Stack: i, set1_addr, set3_addr, i
		Code.put(Code.aload);     // Stack: i, set1_addr, set3[i] -> Correct for call

		addOffset = addMeth.getAdr() - Code.pc;
		Code.put(Code.call);
		Code.put2(addOffset);	// Stack: i

		// Increment i
		Code.loadConst(1);
		Code.put(Code.add);
		Code.putJump(loop3Start);

		Code.fixup(loop3End);
		Code.put(Code.pop); // pop remaining i
	}
	
	//CONDFACTS
	private int returnRelop(Relop relop) {
		if(relop instanceof Relop_eq) {
			return Code.eq;
		} else if (relop instanceof Relop_neq) {
			return Code.ne;
		} else if (relop instanceof Relop_gt) {
			return Code.gt;
		} else if (relop instanceof Relop_gte) {
			return Code.ge;
		} else if (relop instanceof Relop_lt) {
			return Code.lt;
		} else if (relop instanceof Relop_lte) {
			return Code.le;
		} else {
			return 0;
		}
	}
	
	@Override
	public void visit(CondFact_expr condFactExpr) {
		Code.loadConst(0);
		Code.putFalseJump(Code.ne, 0);
		skipCondFact.push(Code.pc - 2);
	}
	
	@Override
	public void visit(CondFact_relop condFactRelop) {
		Code.putFalseJump(returnRelop(condFactRelop.getRelop()), 0);
		skipCondFact.push(Code.pc - 2);
	}
	
	@Override
	public void visit(CondTerm condTerm) {
		Code.putJump(0);
		skipCondition.push(Code.pc - 2);
		while(!skipCondFact.empty()) {
			Code.fixup(skipCondFact.pop());
		}
	}
	
	@Override
	public void visit(Condition condition) {
		Code.putJump(0);
		skipThen.push(Code.pc - 2);
		while(!skipCondition.empty()) {
			Code.fixup(skipCondition.pop());
		}
	}
	
	//STATEMENTS
	@Override
	public void visit(Statement_if statementIf) {
		Code.fixup(skipThen.pop());
	}
	
	@Override
	public void visit(Statement_if_else statementIfElse) {
		Code.fixup(skipElse.pop());
	}
	
	@Override
	public void visit(ElseSeparate e) {
		Code.putJump(0);
		skipElse.push(Code.pc - 2);
		Code.fixup(skipThen.pop());
	}
	
	@Override
	public void visit(DoSeparate doSeparate) {
		doBegin.push(Code.pc);
		breakJump.push(new ArrayList<Integer>());
		continueJump.push(new ArrayList<Integer>());
	}
	
	@Override
	public void visit(Statement_do_while statementDoWhile) {
		Code.putJump(doBegin.pop());
		Code.fixup(skipThen.pop());
		while(!breakJump.peek().isEmpty()) {
			Code.fixup(breakJump.peek().remove(0));
		}
		breakJump.pop();
	}
	
	@Override
	public void visit(DesignatorEpsilon designatorEpsilon) {
		forBegin.push(Code.pc);
	}
	
	@Override
	public void visit(Statement_for statementFor) {
		Code.putJump(forBegin.pop());
		Code.fixup(skipThen.pop());
	}
	
	@Override
	public void visit(Statement_break statementBreak) {
		Code.putJump(0);
		breakJump.peek().add(Code.pc - 2);
	}
	
	@Override
	public void visit(Statement_continue statementContinue) {
		Code.putJump(0);
		continueJump.peek().add(Code.pc - 2);
	}
	
	@Override
	public void visit(WhileSeparate whileSeparate) {
		while(!continueJump.peek().isEmpty()) {
			Code.fixup(continueJump.peek().remove(0));
		}
		continueJump.pop();
	}
	
	//EXPR TERM
	@Override
	public void visit(Expr_addop exprAddop) {
		if(exprAddop.getAddop() instanceof Addop_plus) {
			Code.put(Code.add);
		} else if (exprAddop.getAddop() instanceof Addop_minus) {
			Code.put(Code.sub);
		}
	}
	
	@Override
	public void visit(Expr_map exprMap) {
		Code.loadConst(0);

        Code.load(exprMap.getDesignator1().obj);
        Code.loadConst(0);
        int jumpAdr = Code.pc;
        Code.put(Code.dup2);
        Code.put(Code.aload);

        int offset = exprMap.getDesignator().obj.getAdr() - Code.pc;
        Code.put(Code.call);
        Code.put2(offset);

        Code.put(Code.dup_x2);
        Code.put(Code.pop);
        Code.put(Code.dup_x1);
        Code.put(Code.pop);
        Code.put(Code.pop);
        Code.put(Code.dup_x2);
        Code.put(Code.pop);
        Code.put(Code.add);
        Code.put(Code.dup_x1);
        Code.put(Code.pop);
        Code.load(exprMap.getDesignator1().obj);
        Code.put(Code.dup_x1);
        Code.put(Code.pop);
        Code.loadConst(1);
        Code.put(Code.add);

        Code.put(Code.dup);
        Code.load(exprMap.getDesignator1().obj);
        Code.put(Code.arraylength);
        Code.putFalseJump(Code.eq, jumpAdr);


        Code.put(Code.pop);
        Code.put(Code.pop);
	}
	
	@Override
	public void visit(Term_mulop termMulop) {
		if(termMulop.getMulop() instanceof Mulop_mul) {
			Code.put(Code.mul);
		} else if (termMulop.getMulop() instanceof Mulop_div) {
			Code.put(Code.div);
		}	else if (termMulop.getMulop() instanceof Mulop_mod) {
			Code.put(Code.rem);
		}
	}

}
