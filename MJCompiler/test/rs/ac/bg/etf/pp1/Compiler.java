package rs.ac.bg.etf.pp1;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileReader;
import java.io.IOException;
import java.io.Reader;

import java_cup.runtime.*;

import org.apache.log4j.Logger;
import org.apache.log4j.xml.DOMConfigurator;

import rs.ac.bg.etf.pp1.ast.*;
import rs.ac.bg.etf.pp1.util.Log4JUtils;
import rs.etf.pp1.mj.runtime.Code;
import rs.etf.pp1.symboltable.*;
import rs.etf.pp1.symboltable.concepts.*;

public class Compiler {

	static {
		DOMConfigurator.configure(Log4JUtils.instance().findLoggerConfigFile());
		Log4JUtils.instance().prepareLogFile(Logger.getRootLogger());
	}
	
	public static void main(String[] args) throws Exception {
		
		Logger log = Logger.getLogger(Compiler.class);
		
		Reader br = null;
		try {
			File sourceCode = new File("test/program.mj");
			log.info("Compiling source file: " + sourceCode.getAbsolutePath());
			
			br = new BufferedReader(new FileReader(sourceCode));
			Yylex lexer = new Yylex(br);
			
			MJParser p = new MJParser(lexer);
	        Symbol s = p.parse();  //formiranje AST
	        
	        Program prog = (Program)(s.value); 
	        
			// ispis AST
			log.info(prog.toString(""));
			log.info("=====================================================================");

			//Init tabele simbola
			Tab.init();
			Struct boolType = new Struct(Struct.Bool);
			Obj boolObj = Tab.insert(Obj.Type, "bool", boolType);
			boolObj.setAdr(-1);
			boolObj.setLevel(-1);
			
			Struct setType = new Struct(Struct.Enum, Tab.intType);
			Obj setObj = Tab.insert(Obj.Type, "set", setType);
			setObj.setAdr(-1);
			setObj.setLevel(-1);
			
			for(Obj param: Tab.find("ord").getLocalSymbols()){ 
				param.setFpPos(1);
			}
	        for(Obj param: Tab.find("chr").getLocalSymbols()){
	        	param.setFpPos(1);
	        }
	        for(Obj param: Tab.find("len").getLocalSymbols()){
	        	param.setFpPos(1);
	        }
	        
	        Obj addMeth = new Obj(Obj.Meth, "add", Tab.noType, 0, 2);
	        Tab.currentScope.addToLocals(addMeth);
	        {
	            Tab.openScope();
	            
	            Tab.currentScope().addToLocals(new Obj(Obj.Var, "a", setType, 0, 1));
	            Tab.currentScope().addToLocals(new Obj(Obj.Var, "b", Tab.intType, 0, 1));
	            
	            addMeth.setLocals(Tab.currentScope().getLocals());
	            for(Obj param: addMeth.getLocalSymbols()){ param.setFpPos(1); }
	            
	            Tab.closeScope();
	        }
	        
	        Obj addAllMeth = new Obj(Obj.Meth, "addAll", Tab.noType, 0, 2);
	        Tab.currentScope.addToLocals(addAllMeth);
	        {
	            Tab.openScope();
	            
	            Tab.currentScope().addToLocals(new Obj(Obj.Var, "a", setType, 0, 1));
	            Tab.currentScope().addToLocals(new Obj(Obj.Var, "b", new Struct(Struct.Array, Tab.intType), 0, 1));
	            
	            addAllMeth.setLocals(Tab.currentScope().getLocals());
	            for(Obj param: addAllMeth.getLocalSymbols()){ param.setFpPos(1); }
	            
	            Tab.closeScope();
	        }
			
			//Semanticka analiza
			SemAnalyzer sa = new SemAnalyzer();
			prog.traverseBottomUp(sa);
						
			
			//Ispis tabele simbola
			log.info("=====================================================================");
			Tab.dump();
			
			if(!p.errorDetected && sa.passed()){				
				//Code generating
				File objFile = new File("test/program.obj");
				if(objFile.exists()) objFile.delete();
				
				CodeGenerator codeGenerator = new CodeGenerator();
				prog.traverseBottomUp(codeGenerator);
				Code.dataSize = sa.nVars;
				Code.mainPc = codeGenerator.getMainPc();
				Code.write(new FileOutputStream(objFile));
				log.info("Successfully generated code!");
			}else{
				log.error("Parsing failed!");
			}
			
		} 
		finally {
			if (br != null) try { br.close(); } catch (IOException e1) { log.error(e1.getMessage(), e1); }
		}

	}
	
	
}
