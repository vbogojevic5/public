package rs.ac.bg.etf.pp1;

import java.util.ArrayList;
import java.util.List;
import java.util.Stack;

import rs.ac.bg.etf.pp1.ast.*;
import rs.ac.bg.etf.pp1.ast.VisitorAdaptor;
import rs.etf.pp1.symboltable.concepts.Struct;

public class ActParCounter extends VisitorAdaptor {
	
	List<Struct> finalList = new ArrayList<>();
	
	Stack<List<Struct>> lists = new Stack<>();

	@Override 
	public void visit (ActParsBegin actParsBegin) {
		lists.push(new ArrayList<>());
	}
	
	@Override
	public void visit(ActPar actPar) {
		lists.peek().add(actPar.getExpr().struct);
	}
	
	@Override
	public void visit(ActPars_list actParsList) {
		finalList = lists.pop();
	}
	
	@Override
	public void visit(ActPars_e actParsE) {
		finalList = lists.pop();
	}
}
